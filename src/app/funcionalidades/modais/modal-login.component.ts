import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Autenticacao } from '../../core/autenticacao';
import { AvisosService } from '../../core/avisos.service';
import { ModaisService } from '../../core/modais.service';
import { DialogoComponent } from '../../ui/dialogo.component';
import { EstadoGravacao } from './estado-gravacao';

@Component({
  selector: 'app-modal-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [DialogoComponent, ReactiveFormsModule],
  template: `
    <app-dialogo titulo="Entrar para editar" [pequeno]="true" (fechar)="modais.fechar()">
      <form [formGroup]="form" [class.gravando]="estado.gravando()" (ngSubmit)="entrar()">
        <div class="campos campos-1">
          <label class="campo">
            <span>E-mail</span>
            <input type="email" formControlName="email" required autocomplete="username" autofocus />
          </label>
          <label class="campo">
            <span>Senha</span>
            <input type="password" formControlName="senha" required autocomplete="current-password" />
          </label>
        </div>
        @if (estado.erro()) {
          <p class="erro-form">{{ estado.erro() }}</p>
        }
        <div class="modal-acoes">
          <button type="submit" class="btn-primario btn-confirmar">Entrar</button>
        </div>
      </form>
    </app-dialogo>
  `,
})
export class ModalLoginComponent {
  private readonly auth = inject(Autenticacao);
  private readonly avisos = inject(AvisosService);
  protected readonly modais = inject(ModaisService);
  protected readonly estado = new EstadoGravacao();

  protected readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  protected async entrar(): Promise<void> {
    if (this.form.invalid) {
      this.estado.erro.set('Informe e-mail e senha.');
      return;
    }
    const { email, senha } = this.form.getRawValue();
    if (await this.estado.executar(() => this.auth.entrar(email, senha), '')) {
      this.modais.fechar();
      this.avisos.mostrar('Login feito.');
    }
  }
}
